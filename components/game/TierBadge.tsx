"use client";

import { motion } from "motion/react";
import { TIER_BY_ID, type ItemTier } from "@/lib/tiers";

interface Props {
  tier: ItemTier;
  points?: number;
  reducedMotion?: boolean;
  withBlurb?: boolean;
  size?: "sm" | "lg";
}

export function TierBadge({ tier, points, reducedMotion, withBlurb, size = "lg" }: Props) {
  if (tier === "miss") {
    return (
      <p className={`font-display uppercase tracking-[0.2em] text-drift ${size === "lg" ? "text-[26px]" : "text-[16px]"}`}>
        Time&apos;s up · 0
      </p>
    );
  }
  const t = TIER_BY_ID[tier];
  return (
    <motion.div
      initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.6, filter: "brightness(2.5)" }}
      animate={{ opacity: 1, scale: 1, filter: "brightness(1)" }}
      transition={{ duration: 0.6, ease: [0.34, 1.56, 0.64, 1] }}
      className="flex flex-col items-center"
    >
      <span
        className={`font-display uppercase tracking-[0.2em] ${size === "lg" ? "text-[34px]" : "text-[18px]"}`}
        style={{ color: t.hex, textShadow: `0 0 18px ${t.hex}88` }}
      >
        {t.name}
        {points !== undefined && <span className="text-foam/90"> · {points}</span>}
      </span>
      {withBlurb && <span className="mt-0.5 text-[13px] text-foam/75">{t.blurb}</span>}
    </motion.div>
  );
}
