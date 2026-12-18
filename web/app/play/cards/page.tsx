"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  ExternalLink,
  Globe2,
  Loader2,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { useNetwork } from "@/components/network-provider";
import { ControlPanel } from "@/components/play/control-panel";
import { TableArena } from "@/components/play/table-arena";
import { VerifyPanel } from "@/components/play/verify-panel";
import { useWallet } from "@/components/wallet-provider";
import { callContract } from "@/lib/adena";
import {
  hitDemoHand,
  publicDemoView,
  randomClientSeed,
  sanitizeClientSeed,
  standDemoHand,
  startDemoHand,
  type DemoHand,
} from "@/lib/blackjack";
import { getGame, getHouse } from "@/lib/chain";
import { DEMO_HOUSE } from "@/lib/demo";
import { formatGno } from "@/lib/format";
import type { HouseStats, PlayMode, TableGame, TableSnapshot } from "@/lib/types";

type BusyKind = "deal" | "hit" | "stand" | null;

const sleep = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));

function parseWagerUgnot(value: string): number | null {
  const trimmed = value.trim();
  if (!/^\d{1,4}(\.\d{1,6})?$/.test(trimmed)) return null;
  const [whole, frac = ""] = trimmed.split(".");
  const ugnot = Number(whole) * 1_000_000 + Number((frac + "000000").slice(0, 6));
  return ugnot > 0 ? ugnot : null;
}

function gameFromSnapshot(snapshot: TableSnapshot | null): TableGame | null {
  if (!snapshot) return null;
  if (snapshot.active && snapshot.game) return snapshot.game;
  return snapshot.last ?? null;
}

function snapshotSignature(snapshot: TableSnapshot | null): string {
  if (!snapshot) return "none";
  const game = snapshot.active ? snapshot.game : snapshot.last;
  return JSON.stringify([
    snapshot.active,
    game?.status ?? "",
    game?.startedAt ?? 0,
    game?.settledAt ?? 0,
    game?.hand ?? [],
    game?.dealer ?? [],
    game?.outcome ?? "",
    game?.payout ?? 0,
  ]);
}

function trimMessage(message: string, max = 220): string {
  const compact = message.replace(/\s+/g, " ").trim();
  return compact.length > max ? compact.slice(0, max - 3) + "..." : compact;
}

function cleanActionError(error: unknown): string {
  const raw = error instanceof Error ? error.message : typeof error === "string" ? error : "Transaction failed";
  const lower = raw.toLowerCase();
  if (lower.includes("reject") || lower.includes("denied") || lower.includes("cancel")) {
    return "Request rejected in Adena.";
  }
  if (lower.includes("insufficient")) {
    return "Insufficient balance for this wager and network fee.";
  }
  return trimMessage(raw);
}

export default function CardsPage() {
  const wallet = useWallet();
  const { network, ready } = useNetwork();
  const [mode, setMode] = useState<PlayMode>("demo");
  const [chainReady, setChainReady] = useState(false);
  const [checkingChain, setCheckingChain] = useState(false);
  const [chainError, setChainError] = useState<string | null>(null);
  const [chainCheckNonce, setChainCheckNonce] = useState(0);
  const [chainState, setChainState] = useState<TableSnapshot | null>(null);
  const [house, setHouse] = useState<HouseStats>(DEMO_HOUSE);
  const [demoHouse, setDemoHouse] = useState<HouseStats>(DEMO_HOUSE);
  const [demoHand, setDemoHand] = useState<DemoHand | null>(null);
  const [practice, setPractice] = useState(true);
  const [wagerInput, setWagerInput] = useState("0.5");
  const [clientSeed, setClientSeed] = useState("");
  const [busy, setBusy] = useState<BusyKind>(null);
  const [busyText, setBusyText] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [lastTx, setLastTx] = useState<string | null>(null);
  const [epoch, setEpoch] = useState(0);

  useEffect(() => {
    setClientSeed(randomClientSeed());
  }, []);

  // A connected wallet probes the cards realm. If it answers, the table
  // switches to on-chain mode; if not, demo mode remains fully usable.
  useEffect(() => {
    if (!ready) return;
    const address = wallet.address;
    setMode("demo");
    setChainReady(false);
    setChainState(null);
    setHouse(DEMO_HOUSE);
    setLastTx(null);
    setError(null);
    setNotice(null);
    if (!address) {
      setChainError(null);
      setCheckingChain(false);
      return;
    }

    let alive = true;
    setCheckingChain(true);
    setChainError(null);

    Promise.all([getHouse(network), getGame(network, address)])
      .then(([nextHouse, snapshot]) => {
        if (!alive) return;
        setHouse(nextHouse);
        setChainState(snapshot);
        setChainReady(true);
        setMode("chain");
        setError(null);
        setNotice(null);
        setEpoch((value) => value + 1);
      })
      .catch((caught) => {
        if (!alive) return;
        setChainReady(false);
        setChainError(trimMessage(caught instanceof Error ? caught.message : "RPC unreachable"));
        setHouse(DEMO_HOUSE);
        setMode("demo");
      })
      .finally(() => {
        if (alive) setCheckingChain(false);
      });

    return () => {
      alive = false;
    };
  }, [wallet.address, chainCheckNonce, network, ready]);

  const activeHouse = mode === "demo" ? demoHouse : house;
  const demoView = demoHand ? publicDemoView(demoHand) : null;
  const chainView = useMemo(() => gameFromSnapshot(chainState), [chainState]);
  const view = mode === "demo" ? demoView : chainView;
  const activeHand = view?.status === "player";
  const locked = Boolean(activeHand) || busy !== null;

  const celebrate = useCallback((settled: TableGame) => {
    if (settled.outcome !== "win") return;
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const natural = settled.detail === "natural blackjack";
    void import("canvas-confetti").then((mod) => {
      mod.default({
        particleCount: natural ? 120 : 80,
        spread: natural ? 84 : 68,
        startVelocity: 38,
        origin: { x: 0.5, y: 0.58 },
        colors: ["#c9f53b", "#ffc857", "#5bc8ff", "#ff5b45", "#f3f0e6"],
        disableForReducedMotion: true,
      });
    });
  }, []);

  const recordDemoSettlement = useCallback((wasDone: boolean, next: DemoHand) => {
    if (wasDone || next.status !== "done") return;
    setDemoHouse((previous) => ({
      ...previous,
      totalRounds: previous.totalRounds + 1,
      totalWagered: previous.totalWagered + (next.practice ? 0 : next.wager),
      totalPaid: previous.totalPaid + next.payout,
      houseBankroll: previous.houseBankroll + (next.practice ? 0 : next.wager - next.payout),
    }));
  }, []);

  const resolveWager = (): number | null => {
    if (practice) return 0;
    const wager = parseWagerUgnot(wagerInput);
    if (wager === null) {
      setError("Enter a wager in GNO with up to 6 decimals.");
      return null;
    }
    if (wager < activeHouse.minWager || wager > activeHouse.maxWager) {
      setError(
        `Wager must be between ${formatGno(activeHouse.minWager)} and ${formatGno(activeHouse.maxWager)}.`,
      );
      return null;
    }
    if ((wager * 3) / 2 > activeHouse.houseBankroll) {
      setError("The house bankroll cannot cover this wager right now. Try a smaller wager.");
      return null;
    }
    return wager;
  };

  const submitChain = async (
    kind: Exclude<BusyKind, null>,
    func: string,
    args: string[],
    send: string,
  ) => {
    const address = wallet.address;
    if (!address) {
      setError("Connect Adena to play on-chain.");
      return;
    }
    setBusy(kind);
    setBusyText("Confirm in Adena");
    setError(null);
    setNotice("Confirm the transaction in Adena.");
    const before = snapshotSignature(chainState);

    try {
      const tx = await callContract({
        caller: address,
        pkgPath: network.cardsRealm,
        func,
        args,
        send,
      });
      if (tx.hash) setLastTx(tx.hash);
      setBusyText("Waiting for block");
      setNotice("Transaction sent. Waiting for the cards realm to update.");

      let latest = await getGame(network, address);
      const started = Date.now();
      while (snapshotSignature(latest) === before && Date.now() - started < 24_000) {
        await sleep(1500);
        latest = await getGame(network, address);
      }

      setChainState(latest);
      if (snapshotSignature(latest) !== before) {
        const settled = latest.active ? null : latest.last ?? null;
        if (settled && settled.status === "done") celebrate(settled);
        setNotice(null);
      } else {
        setNotice(
          "Transaction sent, but this RPC has not shown the new table state yet. Wait a moment, then use Sync table.",
        );
      }
      getHouse(network)
        .then((nextHouse) => setHouse(nextHouse))
        .catch(() => undefined);
    } catch (caught) {
      setError(cleanActionError(caught));
      setNotice(null);
    } finally {
      setBusy(null);
      setBusyText(null);
    }
  };

  const handleDeal = async () => {
    if (busy || activeHand) return;
    setError(null);
    setNotice(null);
    const wager = resolveWager();
    if (wager === null) return;

    let seed = sanitizeClientSeed(clientSeed);
    if (!seed) {
      seed = randomClientSeed();
      setClientSeed(seed);
    }

    if (mode === "demo") {
      const next = startDemoHand(wager, seed, wallet.address ?? "demo-table");
      recordDemoSettlement(false, next);
      setDemoHand(next);
      setEpoch((value) => value + 1);
      if (next.status === "done") celebrate(next);
      return;
    }

    setEpoch((value) => value + 1);
    await submitChain("deal", "StartGame", [String(wager), seed], wager > 0 ? `${wager}ugnot` : "");
  };

  const handleHit = async () => {
    if (busy || !activeHand) return;
    setError(null);
    setNotice(null);

    if (mode === "demo") {
      if (!demoHand || demoHand.status !== "player") return;
      const next = hitDemoHand(demoHand);
      recordDemoSettlement(false, next);
      setDemoHand(next);
      if (next.status === "done") celebrate(next);
      return;
    }
    await submitChain("hit", "Hit", [], "");
  };

  const handleStand = async () => {
    if (busy || !activeHand) return;
    setError(null);
    setNotice(null);

    if (mode === "demo") {
      if (!demoHand || demoHand.status !== "player") return;
      const next = standDemoHand(demoHand);
      recordDemoSettlement(false, next);
      setDemoHand(next);
      if (next.status === "done") celebrate(next);
      return;
    }
    await submitChain("stand", "Stand", [], "");
  };

  const handleSelectMode = (next: PlayMode) => {
    if (busy) return;
    if (next === "chain" && (!chainReady || !wallet.address)) return;
    setError(null);
    setNotice(null);
    setMode(next);
  };

  const handlePracticeChange = (next: boolean) => {
    if (locked) return;
    setPractice(next);
    setError(null);
  };

  const handleWagerChange = (value: string) => {
    if (locked || practice) return;
    setWagerInput(value);
    if (error) setError(null);
  };

  return (
    <>
      <section className="relative overflow-hidden border-b border-ink-700/60 bg-ink-950/40">
        <div className="dot-grid pointer-events-none absolute inset-0 opacity-20" aria-hidden="true" />
        <div className="wrap relative py-8 sm:py-10">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <Link
                href="/"
                className="inline-flex items-center gap-2 text-xs font-medium text-muted transition-colors hover:text-lime"
              >
                <ArrowLeft size={14} /> Back to arcade
              </Link>
              <div className="mt-5 flex flex-wrap items-center gap-2">
                <span className="badge badge-lime">Flagship cabinet</span>
                <span className="badge">Cards / Blackjack</span>
                <span className="badge">30-second hands</span>
                <span className="badge badge-sky">
                  <Globe2 size={11} /> {network.name}
                </span>
              </div>
              <h1 className="display mt-4 text-3xl text-paper sm:text-5xl">GIZMO CARDS</h1>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-muted">
                Blackjack with no withdrawal queue. Play free, or wager ugnot and let the realm settle
                your payout in the same transaction.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {wallet.address && (
                <button
                  type="button"
                  onClick={() => setChainCheckNonce((value) => value + 1)}
                  disabled={busy !== null || checkingChain}
                  className="btn btn-secondary btn-sm"
                >
                  {checkingChain ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : (
                    <RefreshCw size={14} />
                  )}
                  Sync table
                </button>
              )}
              <a
                href={network.links.cards}
                target="_blank"
                rel="noreferrer"
                className="btn btn-secondary btn-sm"
              >
                Rules on gnoweb <ExternalLink size={13} />
              </a>
            </div>
          </div>
        </div>
      </section>

      <div className="wrap py-8 sm:py-10">
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <TableArena
              view={view}
              mode={mode}
              house={activeHouse}
              epoch={epoch}
              busyLabel={busyText}
              lastTx={mode === "chain" ? lastTx : null}
            />
          </div>
          <div className="lg:col-span-4">
            <ControlPanel
              mode={mode}
              onSelectMode={handleSelectMode}
              walletAddress={wallet.address}
              connecting={wallet.connecting}
              chainReady={chainReady}
              checkingChain={checkingChain}
              chainError={chainError}
              onConnect={() => void wallet.connect()}
              onRetryChain={() => setChainCheckNonce((value) => value + 1)}
              view={view}
              activeHand={Boolean(activeHand)}
              practice={practice}
              onPracticeChange={handlePracticeChange}
              wagerInput={wagerInput}
              onWagerChange={handleWagerChange}
              clientSeed={clientSeed}
              onSeedChange={setClientSeed}
              onRandomizeSeed={() => setClientSeed(randomClientSeed())}
              onDeal={() => void handleDeal()}
              onHit={() => void handleHit()}
              onStand={() => void handleStand()}
              busy={busy !== null}
              busyLabel={busyText}
              error={error}
              notice={notice}
              house={activeHouse}
            />
          </div>
        </div>

        <div className="mt-5">
          <VerifyPanel view={view} mode={mode} />
        </div>

        <div className="mt-5 grid gap-5 md:grid-cols-2">
          <div className="panel-flat p-5 sm:p-6">
            <div className="flex items-center gap-2">
              <ShieldCheck size={16} className="text-lime" />
              <p className="label text-lime">Payouts</p>
            </div>
            <dl className="mt-4 space-y-3 text-sm">
              {[
                ["Natural blackjack (two-card 21)", "2.5x"],
                ["Standard winning hand", "2x"],
                ["Push", "Stake returned"],
                ["Losing hand", "0"],
              ].map(([label, value]) => (
                <div
                  key={label}
                  className="flex items-center justify-between gap-4 border-b border-ink-700/60 pb-3 last:border-b-0 last:pb-0"
                >
                  <dt className="text-muted">{label}</dt>
                  <dd className="num shrink-0 font-semibold text-paper">{value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="panel-flat p-5 sm:p-6">
            <p className="label text-lime">House rules</p>
            <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-muted">
              <li>Dealer stands on all 17, including soft 17.</li>
              <li>Blackjack is a two-card 21. Both sides natural is a push.</li>
              <li>Practice rounds pay nothing, earn no XP, and stay off the leaderboard.</li>
              <li>
                Live wagers run from 0.1 to 10 GNO. The house must cover 1.5x before a hand starts.
              </li>
              <li>
                Table state is stored in <span className="font-mono text-paper">{network.cardsRealm}</span>{" "}
                on <span className="font-mono text-paper">{network.chainId}</span>.
              </li>
            </ul>
            <Link href="/leaderboard" className="btn btn-secondary btn-sm mt-5">
              Check your rank <ArrowUpRight size={14} />
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}
