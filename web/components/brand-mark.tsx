const PATTERN = [
  [0, 1, 0, 1, 0],
  [0, 1, 1, 1, 0],
  [1, 1, 1, 1, 1],
  [1, 0, 1, 0, 1],
  [1, 0, 0, 0, 1],
];

export function BrandMark({ size = "md" }: { size?: "sm" | "md" }) {
  const box = size === "sm" ? "h-8 w-8" : "h-10 w-10";
  const cell = size === "sm" ? "h-[3.5px] w-[3.5px]" : "h-1 w-1";
  return (
    <span
      aria-hidden="true"
      className={`inline-grid ${box} shrink-0 place-items-center rounded-[10px] border border-lime/30 bg-ink-950`}
    >
      <span className="grid grid-cols-5 gap-[2px]">
        {PATTERN.flatMap((row, rowIndex) =>
          row.map((on, colIndex) => (
            <span
              key={`${rowIndex}-${colIndex}`}
              className={`${cell} ${on ? "bg-lime" : "bg-transparent"}`}
            />
          )),
        )}
      </span>
    </span>
  );
}

export function Wordmark({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <BrandMark size={compact ? "sm" : "md"} />
      <span className="flex flex-col leading-none">
        <span className="font-display text-[1.12rem] tracking-[0.01em] text-paper">GIZMO</span>
        {!compact && (
          <span className="mt-1 font-mono text-[0.58rem] uppercase tracking-[0.2em] text-muted">
            On-chain arcade
          </span>
        )}
      </span>
    </span>
  );
}
