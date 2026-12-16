export function DemoModeNote({ walletAddress }: { walletAddress: string | null }) {
  return (
    <p className="mt-3 rounded-[12px] border border-ink-700 bg-ink-950/50 px-3 py-2.5 text-[0.7rem] leading-relaxed text-muted">
      {walletAddress
        ? "You are on the demo table. Switch to On-chain to play for ugnot with your connected Adena account."
        : "Playing locally with the same deck, payout, and dealer rules as the realm. Connect Adena to move real ugnot."}
    </p>
  );
}
