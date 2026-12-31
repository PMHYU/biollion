import { TIER_BY_ID, type ItemTier } from "@/lib/tiers";

export function TierIcon({ tier, size = 20, className = "" }: { tier: ItemTier | null; size?: number; className?: string }) {
  const c = tier && tier !== "miss" ? TIER_BY_ID[tier].hex : "#3d4f6e";
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: c,
    strokeWidth: 1.6,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    className,
    "aria-hidden": true,
    style: tier && tier !== "miss" && tier !== "plankton" ? { filter: `drop-shadow(0 0 3px ${c}99)` } : undefined,
  };

  switch (tier) {
    case "plankton":
      return (
        <svg {...common}>
          <circle cx="7" cy="9" r="1.6" fill={c} />
          <circle cx="15" cy="7" r="1.2" fill={c} />
          <circle cx="12" cy="15" r="1.8" fill={c} />
          <circle cx="18" cy="16" r="1" fill={c} />
        </svg>
      );
    case "goldfish":
      return (
        <svg {...common}>
          <path d="M3 12 C 7 6, 14 6, 17 12 C 14 18, 7 18, 3 12 Z" />
          <path d="M17 12 L 22 8 L 21 12 L 22 16 Z" fill={c} fillOpacity="0.4" />
          <circle cx="7" cy="11" r="0.9" fill={c} />
        </svg>
      );
    case "schooler":
      return (
        <svg {...common} strokeWidth={1.4}>
          {[
            [2, 7],
            [9, 13],
            [3, 18],
          ].map(([x, y]) => (
            <path key={`${x}${y}`} d={`M${x} ${y} q4 -3.5 8 0 q-4 3.5 -8 0 Z M${x + 8} ${y} l3 -2 v4 Z`} />
          ))}
        </svg>
      );
    case "rare":
      return (
        <svg {...common}>
          <path d="M5 11 C 5 5, 19 5, 19 11 C 16 10, 14 12, 12 11 C 10 12, 8 10, 5 11 Z" fill={c} fillOpacity="0.25" />
          <path d="M8 12 q-1 4 1 9 M12 12 q1 4 -1 9 M16 12 q-1 4 1 8" />
        </svg>
      );
    case "deepcut":
      return (
        <svg {...common}>
          <path d="M9 9 C 8 4, 4 3, 3 5" />
          <circle cx="3" cy="5" r="1.8" fill={c} />
          <path d="M6 15 C 6 9, 15 8, 20 13 L 22 11 L 22 17 L 20 15 C 16 20, 8 20, 6 15 Z" />
          <path d="M7 16 l1.5 -2 l1.5 2 l1.5 -2" />
        </svg>
      );
    case "mrharts":
      return (
        <svg {...common}>
          <path d="M3 14 C 3 10, 6 9, 9 9 H 17 C 20 9, 21 11, 21 14 C 21 17, 20 19, 17 19 H 9 C 6 19, 3 18, 3 14 Z" fill={c} fillOpacity="0.35" />
          <path d="M9 9 L 10 6 H 14 L 15 9 M12 6 V 4" />
          <circle cx="9" cy="14" r="1.3" fill={c} />
          <circle cx="14" cy="14" r="1.3" fill={c} />
          <path d="M19 3 l0.8 1.8 1.8 0.8 -1.8 0.8 -0.8 1.8 -0.8 -1.8 -1.8 -0.8 1.8 -0.8 Z" fill={c} stroke="none" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="7" strokeDasharray="2.5 3" />
        </svg>
      );
  }
}
