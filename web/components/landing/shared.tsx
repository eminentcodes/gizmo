import type { MatchRecord } from "@/lib/types";
import { formatGno } from "@/lib/format";

export function Skeleton({ className = "" }: { className?: string }) {
  return <span className={`skeleton block ${className}`} aria-hidden="true" />;
}

export function outcomeTone(outcome: string): string {
  if (outcome === "win") return "badge-lime";
  if (outcome === "push") return "badge-gold";
  return "badge-coral";
}

export function netResult(match: MatchRecord): { text: string; tone: string } {
  if (match.practice) return { text: "Free round", tone: "text-muted" };
  const net = match.payout - match.wager;
  const sign = net > 0 ? "+" : net < 0 ? "-" : "";
  const tone = net > 0 ? "text-lime" : net < 0 ? "text-coral" : "text-gold";
  return { text: `${sign}${formatGno(Math.abs(net))}`, tone };
}
