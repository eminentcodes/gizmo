import { cardRank, cardSuit } from "@/lib/blackjack";

type CardSize = "sm" | "md" | "lg";

const SIZE_STYLES: Record<CardSize, { box: string; corner: string; suit: string; center: string }> = {
  sm: {
    box: "h-[68px] w-[48px] rounded-[14px]",
    corner: "text-[11px] leading-none",
    suit: "text-[10px] leading-none",
    center: "text-2xl",
  },
  md: {
    box: "h-[108px] w-[76px] rounded-[14px]",
    corner: "text-sm leading-none",
    suit: "text-xs leading-none",
    center: "text-[2.1rem]",
  },
  lg: {
    box: "h-[128px] w-[90px] rounded-[14px] sm:h-[152px] sm:w-[108px]",
    corner: "text-base leading-none sm:text-lg",
    suit: "text-[11px] leading-none sm:text-xs",
    center: "text-4xl sm:text-[3.1rem]",
  },
};

export function PlayingCard({
  card,
  hidden = false,
  size = "md",
  delay = 0,
  label,
  className = "",
}: {
  card?: number | null;
  hidden?: boolean;
  size?: CardSize;
  delay?: number;
  label?: string;
  className?: string;
}) {
  const styles = SIZE_STYLES[size];

  if (hidden) {
    return (
      <div
        role="img"
        aria-label={label || "Face-down card"}
        className={`card-deal card-shadow card-back-pattern relative shrink-0 overflow-hidden border-2 border-ink-700 ${styles.box} ${className}`}
        style={{ animationDelay: `${delay}ms` }}
      >
        <div className="absolute inset-[5px] rounded-[10px] border border-lime/45" />
        <div className="absolute inset-0 grid place-items-center">
          <span className="h-5 w-5 rotate-45 border-2 border-lime/80 bg-ink-950/80 sm:h-6 sm:w-6" />
        </div>
      </div>
    );
  }

  if (card === null || card === undefined || card < 0 || card > 51) {
    return (
      <div
        role="img"
        aria-label="Empty card slot"
        className={`shrink-0 rounded-[14px] border border-dashed border-ink-600 bg-ink-850/50 ${styles.box} ${className}`}
      />
    );
  }

  const rank = cardRank(card);
  const suit = cardSuit(card);
  const ink = suit.red ? "#c8372a" : "#0a1220";
  const accessible = label || `${rank} of ${suit.name}`;

  return (
    <div
      role="img"
      aria-label={accessible}
      className={`card-deal card-shadow relative shrink-0 select-none overflow-hidden border border-[#d7d0bf] bg-[#f8f4e9] ${styles.box} ${className}`}
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="absolute left-1.5 top-1.5 flex flex-col items-center sm:left-2 sm:top-2" style={{ color: ink }}>
        <span className={`font-mono font-bold tracking-[-0.08em] ${styles.corner}`}>{rank}</span>
        <span className={`mt-0.5 ${styles.suit}`}>{suit.symbol}</span>
      </div>
      <div className="absolute inset-0 grid place-items-center">
        <span className={styles.center} style={{ color: ink }}>
          {suit.symbol}
        </span>
      </div>
      <div
        className="absolute bottom-1.5 right-1.5 flex rotate-180 flex-col items-center sm:bottom-2 sm:right-2"
        style={{ color: ink }}
      >
        <span className={`font-mono font-bold tracking-[-0.08em] ${styles.corner}`}>{rank}</span>
        <span className={`mt-0.5 ${styles.suit}`}>{suit.symbol}</span>
      </div>
    </div>
  );
}
