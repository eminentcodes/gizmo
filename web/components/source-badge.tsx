import type { DataSource } from "@/lib/types";
import { RPC_HOST } from "@/lib/chain";

export function SourceBadge({
  source,
  loading = false,
  reason,
}: {
  source: DataSource;
  loading?: boolean;
  reason?: string;
}) {
  if (loading) {
    return (
      <span className="badge" title={`Querying ${RPC_HOST}`}>
        <span className="status-dot status-dot-off" />
        Reading {RPC_HOST}
      </span>
    );
  }
  if (source === "chain") {
    return (
      <span className="badge badge-lime" title={`Live state from ${RPC_HOST}`}>
        <span className="status-dot" />
        Live from {RPC_HOST}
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
