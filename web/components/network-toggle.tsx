"use client";

import { Globe2 } from "lucide-react";
import { NETWORK_LIST } from "@/lib/networks";
import { useNetwork } from "./network-provider";

export function NetworkToggle({ fullWidth = false }: { fullWidth?: boolean }) {
  const { networkId, setNetwork, ready } = useNetwork();

  return (
    <div
      role="group"
      aria-label="Select Gno network"
      title="Switch between Gno.land Mainnet and Onyx Testnet. Match the network in Adena before sending transactions."
      className={`inline-flex items-center gap-0.5 rounded-full border border-ink-600 bg-ink-950/80 p-0.5 ${
        fullWidth ? "grid w-full grid-cols-2" : ""
      }`}
    >
      {!fullWidth && (
        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-muted" aria-hidden="true">
          <Globe2 size={13} />
        </span>
      )}
      {NETWORK_LIST.map((network) => {
        const active = networkId === network.id;
        const activeClass = network.isTestnet
          ? "border-gold/40 bg-gold/15 text-gold"
          : "border-lime/40 bg-lime/15 text-lime";
        const dotClass = active
          ? network.isTestnet
            ? "bg-gold shadow-[0_0_0_3px_rgba(255,200,87,0.12)]"
            : "bg-lime shadow-[0_0_0_3px_rgba(201,245,59,0.12)]"
          : "bg-ink-600";

        return (
          <button
            key={network.id}
            type="button"
            onClick={() => setNetwork(network.id)}
            disabled={!ready}
            aria-pressed={active}
            title={`${network.name} (${network.chainId})`}
            className={`inline-flex items-center justify-center gap-1.5 rounded-full border px-2.5 py-1.5 font-mono text-[0.6rem] font-semibold uppercase tracking-[0.12em] transition-colors disabled:opacity-60 ${
              active ? activeClass : "border-transparent text-muted hover:bg-ink-800 hover:text-paper"
            }`}
          >
            <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${dotClass}`} />
            {network.label}
          </button>
        );
      })}
    </div>
  );
}
