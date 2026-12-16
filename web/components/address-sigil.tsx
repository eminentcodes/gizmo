const PALETTES = [
  { ink: "#c9f53b", dim: "rgba(201,245,59,0.18)" },
  { ink: "#5bc8ff", dim: "rgba(91,200,255,0.18)" },
  { ink: "#ffc857", dim: "rgba(255,200,87,0.18)" },
  { ink: "#ff5b45", dim: "rgba(255,91,69,0.18)" },
] as const;

function hashString(value: string): number {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function cellsFor(address: string): boolean[] {
  const hash = hashString(address);
  const palette = PALETTES[hash % PALETTES.length];
  const bits: boolean[] = [];
  // 3 independent columns mirrored around the center column produce a
  // symmetric, deterministic 5x5 pass sigil for every address.
  for (let row = 0; row < 5; row++) {
    const rowBits: boolean[] = [];
    for (let col = 0; col < 3; col++) {
      const bitIndex = row * 3 + col;
      const shifted = (hash >>> (bitIndex % 24)) ^ Math.imul(row + 3, col + 11);
      rowBits.push((shifted & 1) === 1 || (row === 2 && col === 1));
    }
    const fullRow = [rowBits[0], rowBits[1], rowBits[2], rowBits[1], rowBits[0]];
    bits.push(...fullRow);
  }
  return bits.map((on, index) => on || index === 12);
}

export function AddressSigil({
  address,
  size = 36,
  className = "",
}: {
  address: string;
  size?: number;
  className?: string;
}) {
  const hash = hashString(address);
  const palette = PALETTES[hash % PALETTES.length];
  const cells = cellsFor(address);
  return (
    <span
      aria-hidden="true"
      className={`inline-grid shrink-0 place-items-center rounded-[10px] border ${className}`}
      style={{
        width: size,
        height: size,
        padding: Math.max(4, Math.round(size * 0.14)),
        borderColor: palette.dim,
        backgroundColor: "#070d19",
      }}
    >
      <span className="grid h-full w-full grid-cols-5 grid-rows-5 gap-[2px]">
        {cells.map((on, index) => (
          <span
            key={index}
            className="rounded-[1px]"
            style={{ backgroundColor: on ? palette.ink : "rgba(148,161,184,0.08)" }}
          />
        ))}
      </span>
    </span>
  );
}
