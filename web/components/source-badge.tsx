"use client";

import type { DataSource } from "@/lib/types";
import { useNetwork } from "./network-provider";

export function SourceBadge({
  source,
  loading = false,
  reason,
}: {
  source: DataSource;
  loading?: boolean;
  reason?: string;
}) {
  const { network } = useNetwork();
  const rpcHost = network.rpcHost;

  if (loading) {
    return (
      <span className="badge" title={`Querying ${rpcHost}`}>
        <span className="status-dot status-dot-off" />
        Reading {rpcHost}
      </span>
    );
  }
  if (source === "chain") {
    return (
      <span className="badge badge-lime" title={`Live state from ${rpcHost}`}>
        <span className="status-dot" />
        Live from {rpcHost}
      </span>
    );
  }
  return (
    <span
      className="badge badge-gold"
      title={reason ? `RPC unavailable: ${reason}. Showing clearly marked sample data.` : "Showing sample data"}
    >
      <span className="status-dot status-dot-demo" />
      Preview data
    </span>
  );
}
