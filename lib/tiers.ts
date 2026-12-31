import { RAREST_CALLOUT } from "./brand";

export type TierId = "mrharts" | "deepcut" | "rare" | "schooler" | "goldfish" | "plankton";
export type ItemTier = TierId | "miss";

export interface Tier {
  id: TierId;
  name: string;
  maxShare: number;
  points: number;
  color: string;
  hex: string;
  emoji: string;
  blurb: string;
}

export const TIERS: readonly Tier[] = [
  { id: "mrharts", name: "Mr. Harts", maxShare: 0.02, points: 100, color: "tier-mrharts", hex: "#ffd166", emoji: "🟨", blurb: RAREST_CALLOUT },
  { id: "deepcut", name: "Deep cut", maxShare: 0.06, points: 80, color: "tier-deepcut", hex: "#9d7bff", emoji: "🟪", blurb: "Hardly anyone went down there." },
  { id: "rare", name: "Rare", maxShare: 0.12, points: 60, color: "tier-rare", hex: "#ff5252", emoji: "🟥", blurb: "Properly uncommon." },
  { id: "schooler", name: "Schooler", maxShare: 0.25, points: 40, color: "tier-schooler", hex: "#4de3ff", emoji: "🟦", blurb: "Swimming with a small school." },
  { id: "goldfish", name: "Goldfish", maxShare: 0.5, points: 20, color: "tier-goldfish", hex: "#bdeeff", emoji: "🩵", blurb: "A fair few thought of that too." },
  { id: "plankton", name: "Plankton", maxShare: Infinity, points: 10, color: "tier-plankton", hex: "#8fa3c4", emoji: "⬜", blurb: "Everyone's first thought." },
];

export const MISS_EMOJI = "⬛";

export const TIER_BY_ID: Record<TierId, Tier> = Object.fromEntries(TIERS.map((t) => [t.id, t])) as Record<TierId, Tier>;

export const PRIOR_WEIGHT = 8;

export const PRIOR_SHARE: Record<number, number> = { 1: 0.015, 2: 0.05, 3: 0.15, 4: 0.3, 5: 0.6 };

export function estimateShare(countOthers: number, totalOthers: number, prior: number, k = PRIOR_WEIGHT): number {
  const p = PRIOR_SHARE[prior] ?? PRIOR_SHARE[3];
  return (countOthers + k * p) / (totalOthers + k);
}

export function tierForShare(share: number): Tier {
  return TIERS.find((t) => share < t.maxShare) ?? TIERS[TIERS.length - 1];
}

export function tierEmoji(tier: ItemTier | null | undefined): string {
  if (!tier || tier === "miss") return MISS_EMOJI;
  return TIER_BY_ID[tier]?.emoji ?? MISS_EMOJI;
}

export const PROMPTS_PER_DAY = 7;
export const PROMPT_SECONDS = 25;
export const PROMPT_GRACE_SECONDS = 2;
export const MAX_ATTEMPTS_PER_PROMPT = 15;
