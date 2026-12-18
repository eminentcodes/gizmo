"use client";

import {
  AlertTriangle,
  Hand,
  Info,
  Loader2,
  Lock,
  Play,
  Plus,
  RotateCcw,
  Shuffle,
  Wallet,
} from "lucide-react";
import { DemoModeNote } from "./demo-note";
import { useNetwork } from "@/components/network-provider";
import { formatGno, formatNumber, shortAddress } from "@/lib/format";
import type { HouseStats, PlayMode, TableGame } from "@/lib/types";

const QUICK_WAGERS = ["0.1", "0.5", "1", "5"] as const;

export interface ControlPanelProps {
  mode: PlayMode;
  onSelectMode: (mode: PlayMode) => void;
  walletAddress: string | null;
  connecting: boolean;
  chainReady: boolean;
  checkingChain: boolean;
  chainError: string | null;
  onConnect: () => void;
  onRetryChain: () => void;
  view: TableGame | null;
  activeHand: boolean;
  practice: boolean;
  onPracticeChange: (practice: boolean) => void;
  wagerInput: string;
  onWagerChange: (value: string) => void;
  clientSeed: string;
  onSeedChange: (value: string) => void;
  onRandomizeSeed: () => void;
  onDeal: () => void;
  onHit: () => void;
  onStand: () => void;
  busy: boolean;
  busyLabel: string | null;
  error: string | null;
  notice: string | null;
  house: HouseStats;
}

export function ControlPanel(props: ControlPanelProps) {
  const { network } = useNetwork();
  const {
    mode,
    onSelectMode,
    walletAddress,
    connecting,
    chainReady,
    checkingChain,
    chainError,
    onConnect,
    onRetryChain,
    view,
    activeHand,
    practice,
    onPracticeChange,
    wagerInput,
    onWagerChange,
    clientSeed,
    onSeedChange,
    onRandomizeSeed,
    onDeal,
    onHit,
    onStand,
    busy,
    busyLabel,
    error,
    notice,
    house,
  } = props;

  const locked = activeHand || busy;
  const numericWager = Number(wagerInput);
  const dealLabel = busy
    ? busyLabel || "Working"
    : mode === "chain"
      ? practice
        ? "Deal practice hand"
        : "Deal live hand"
      : "Deal demo hand";

  return (
    <aside className="panel-flat h-fit p-5 sm:p-6 lg:sticky lg:top-[88px]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="label text-lime">Table controls</p>
          <h2 className="display mt-2 text-xl text-paper">TAKE YOUR SEAT</h2>
        </div>
        <span className={`badge ${mode === "chain" ? "badge-lime" : "badge-gold"}`}>
          <span className={`status-dot ${mode === "chain" ? "" : "status-dot-demo"}`} />
          {mode === "chain" ? "On-chain" : "Demo"}
        </span>
      </div>

      {/* Table source */}
      <div className="mt-5 grid grid-cols-2 gap-1 rounded-full border border-ink-700 bg-ink-950 p-1">
        <button
          type="button"
          onClick={() => onSelectMode("demo")}
          disabled={busy || mode === "demo"}
          className={`rounded-full px-3 py-2 text-xs font-semibold transition-colors ${
            mode === "demo"
              ? "bg-lime text-[#0a1010]"
              : "text-muted hover:text-paper disabled:opacity-60"
          }`}
        >
          Demo table
        </button>
        <button
          type="button"
          onClick={() => {
            if (mode === "chain") return;
            if (!walletAddress) {
              onConnect();
              return;
            }
            if (!chainReady) {
              onRetryChain();
              return;
            }
            onSelectMode("chain");
          }}
          disabled={busy || checkingChain || mode === "chain"}
          title={
            mode === "chain"
              ? "Playing against the on-chain cards realm"
              : !walletAddress
                ? "Connect Adena to play on-chain"
                : !chainReady
                  ? "Retry the on-chain table check"
                  : `Play against the on-chain cards realm on ${network.name}`
          }
          className={`inline-flex items-center justify-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold transition-colors ${
            mode === "chain"
              ? "bg-lime text-[#0a1010]"
              : "text-muted hover:text-paper disabled:opacity-60"
          }`}
        >
          {checkingChain ? (
            <Loader2 size={12} className="animate-spin" />
          ) : !chainReady && walletAddress ? (
            <Lock size={12} />
          ) : null}
          On-chain
        </button>
      </div>

      <p className="mt-2 text-[0.68rem] leading-relaxed text-muted">
        {walletAddress
          ? `Adena must be set to ${network.name} (${network.chainId}) for transactions.`
          : `On-chain play uses ${network.name} (${network.chainId}).`}
      </p>

      <div className="mt-4 flex items-center justify-between rounded-[12px] border border-ink-700 bg-ink-950/60 px-3 py-2.5">
        <span className="tiny-caps text-muted">Seat</span>
        <span className="num text-xs text-paper">
          {walletAddress ? shortAddress(walletAddress, 8, 5) : "Guest / demo"}
        </span>
      </div>

      {walletAddress && !chainReady && !checkingChain && (
        <div className="mt-3 rounded-[12px] border border-gold/30 bg-gold/[0.06] p-3 text-xs leading-relaxed text-[#ffe1a1]">
          <p>
            <span className="font-semibold">On-chain table unavailable.</span>{" "}
            {chainError || "The cards realm did not answer."}
          </p>
          <button
            type="button"
            onClick={onRetryChain}
            className="mt-2 inline-flex items-center gap-1.5 font-semibold text-gold underline underline-offset-4"
          >
            Retry on-chain check <RotateCcw size={12} />
          </button>
        </div>
      )}

      {mode === "demo" && <DemoModeNote walletAddress={walletAddress} />}

      {/* Stake mode */}
      <div className="mt-5">
        <div className="flex items-center justify-between gap-2">
          <span className="label">Stake mode</span>
          <span className="font-mono text-[0.64rem] text-muted">
            {practice ? "No wagering" : "Real ugnot"}
          </span>
        </div>
        <div className="mt-2 grid grid-cols-2 gap-1 rounded-full border border-ink-700 bg-ink-950 p-1">
          <button
            type="button"
            onClick={() => onPracticeChange(true)}
            disabled={locked}
            aria-pressed={practice}
            className={`rounded-full px-3 py-2 text-xs font-semibold transition-colors ${
              practice ? "bg-ink-700 text-paper" : "text-muted hover:text-paper disabled:opacity-50"
            }`}
          >
            Practice
          </button>
          <button
            type="button"
            onClick={() => onPracticeChange(false)}
            disabled={locked}
            aria-pressed={!practice}
            className={`rounded-full px-3 py-2 text-xs font-semibold transition-colors ${
              !practice ? "bg-ink-700 text-paper" : "text-muted hover:text-paper disabled:opacity-50"
            }`}
          >
            Live ugnot
          </button>
        </div>
      </div>

      {/* Wager */}
      <div className="mt-4">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="wager" className="label">
            Wager
          </label>
          <span className="font-mono text-[0.64rem] text-muted">
            {formatGno(house.minWager)} to {formatGno(house.maxWager)}
          </span>
        </div>
        <div className="relative mt-2">
          <input
            id="wager"
            className="field num pr-14 text-base"
            inputMode="decimal"
            autoComplete="off"
            spellCheck={false}
            value={practice ? "0" : wagerInput}
            disabled={practice || locked}
            onChange={(event) => onWagerChange(event.target.value.replace(/[^0-9.]/g, ""))}
            aria-describedby="wager-hint"
          />
          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 font-mono text-xs text-muted">
            GNO
          </span>
        </div>
        <div className="mt-2 grid grid-cols-4 gap-1.5">
          {QUICK_WAGERS.map((amount) => {
            const selected = !practice && Number.isFinite(numericWager) && numericWager === Number(amount);
            return (
              <button
                key={amount}
                type="button"
                onClick={() => onWagerChange(amount)}
                disabled={practice || locked}
                className={`num rounded-[10px] border px-2 py-1.5 text-xs transition-colors disabled:opacity-45 ${
                  selected
                    ? "border-lime/55 bg-lime/10 text-lime"
                    : "border-ink-700 bg-ink-950/60 text-muted hover:border-ink-600 hover:text-paper"
                }`}
              >
                {amount}
              </button>
            );
          })}
        </div>
        <p id="wager-hint" className="mt-2 text-[0.7rem] leading-relaxed text-muted">
          {practice
            ? "Practice hands take no wager and earn no XP. Same rules, zero risk."
            : mode === "chain"
              ? "The wager is sent with StartGame. Wins pay from the house bankroll in the same transaction."
              : "Demo credits only. No real ugnot moves in demo mode."}
        </p>
      </div>

      {/* Client seed */}
      <div className="mt-4">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="client-seed" className="label">
            Client seed <span className="normal-case tracking-normal text-muted/70">(optional)</span>
          </label>
          <button
            type="button"
            onClick={onRandomizeSeed}
            disabled={locked}
            className="inline-flex items-center gap-1 text-[0.7rem] font-medium text-lime transition-colors hover:text-lime-bright disabled:opacity-45"
          >
            <Shuffle size={12} /> Randomize
          </button>
        </div>
        <input
          id="client-seed"
          className="field num mt-2 text-xs"
          maxLength={64}
          autoComplete="off"
          spellCheck={false}
          placeholder="Leave blank for a random seed"
          value={clientSeed}
          disabled={locked}
          onChange={(event) => onSeedChange(event.target.value.slice(0, 64))}
        />
        <p className="mt-2 text-[0.7rem] leading-relaxed text-muted">
          Mixed with your address, block height, timestamp, and realm nonce to build the shuffle seed.
        </p>
      </div>

      {/* Actions */}
      <div className="mt-5">
        {!activeHand ? (
          <button
            type="button"
            className="btn btn-primary btn-lg btn-block"
            onClick={onDeal}
            disabled={busy || (mode === "chain" && !walletAddress)}
          >
            {busy ? (
              <Loader2 size={18} className="animate-spin" />
            ) : mode === "chain" ? (
              <Wallet size={18} />
            ) : (
              <Play size={18} />
            )}
            {dealLabel}
          </button>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            <button type="button" className="btn btn-primary btn-lg" onClick={onHit} disabled={busy}>
              {busy ? <Loader2 size={18} className="animate-spin" /> : <Plus size={18} />} Hit
            </button>
            <button type="button" className="btn btn-coral btn-lg" onClick={onStand} disabled={busy}>
              {busy ? <Loader2 size={18} className="animate-spin" /> : <Hand size={18} />} Stand
            </button>
          </div>
        )}

        {!walletAddress && mode === "demo" && (
          <button
            type="button"
            className="btn btn-secondary btn-block mt-3"
            onClick={onConnect}
            disabled={connecting}
          >
            {connecting ? <Loader2 size={16} className="animate-spin" /> : <Wallet size={16} />}
            {connecting ? "Connecting" : "Connect Adena for on-chain play"}
          </button>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="mt-3 flex items-start gap-2 rounded-[12px] border border-coral/35 bg-coral/[0.08] p-3 text-xs leading-relaxed text-[#ffc0b8]"
        >
          <AlertTriangle size={15} className="mt-0.5 shrink-0 text-coral" />
          <span>{error}</span>
        </div>
      )}

      {notice && !error && (
        <div className="mt-3 flex items-start gap-2 rounded-[12px] border border-sky/25 bg-sky/[0.06] p-3 text-xs leading-relaxed text-sky">
          <Info size={15} className="mt-0.5 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* House snapshot */}
      <div className="mt-5 space-y-2.5 border-t border-ink-700/80 pt-4 text-xs">
        <div className="flex items-center justify-between gap-2">
          <span className="text-muted">House bankroll</span>
          <span className="num text-paper">{formatGno(house.houseBankroll)}</span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-muted">Rounds settled</span>
          <span className="num text-paper">{formatNumber(house.totalRounds)}</span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-muted">Active tables</span>
          <span className="num text-paper">{formatNumber(house.activeTables)}</span>
        </div>
      </div>

      <button
        type="button"
        onClick={() => {
          if (!activeHand) {
            onPracticeChange(true);
            onWagerChange("0.5");
          }
        }}
        disabled={activeHand || busy || practice}
        className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-[12px] border border-ink-700 px-3 py-2 text-[0.7rem] text-muted transition-colors hover:border-ink-600 hover:text-paper disabled:hidden"
      >
        <RotateCcw size={12} /> Reset to practice
      </button>
    </aside>
  );
}
